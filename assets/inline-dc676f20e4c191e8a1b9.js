
function _processform_8BACKi(){
	if (BX('bxajaxid_d64400ece6a5c5dd13a2a086b698823b_8BACKi'))
	{
		var obForm = BX('bxajaxid_d64400ece6a5c5dd13a2a086b698823b_8BACKi').form;
		BX.bind(obForm, 'submit', function() {BX.ajax.submitComponentForm(this, 'comp_d64400ece6a5c5dd13a2a086b698823b', true)});
	}
	BX.removeCustomEvent('onAjaxSuccess', _processform_8BACKi);
}
if (BX('bxajaxid_d64400ece6a5c5dd13a2a086b698823b_8BACKi'))
	_processform_8BACKi();
else
	BX.addCustomEvent('onAjaxSuccess', _processform_8BACKi);
